import{T as f}from"./TablePagination-BZ8l4lbp.js";import"./iframe-BtvOo3VJ.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DoQiTI_Y.js";import"./index-Bg82LqBH.js";import"./Select-B7SGq565.js";import"./BUIRoutingProvider-DYGGRSPY.js";import"./openLink-B4sF6Lbl.js";import"./Button-B949pR6m.js";import"./utils-EfuOING2.js";import"./Label-DPNFIRgD.js";import"./Hidden-eHX5Bj47.js";import"./filterDOMProps-QA-AE9bE.js";import"./useLabel-CxKLn0mw.js";import"./useLabels-2pl0wiky.js";import"./number-nhn5OECu.js";import"./I18nProvider-2tNwmpId.js";import"./useButton-DU8e_D9v.js";import"./usePress-CS85Dfaa.js";import"./textSelection-DeRxzHHU.js";import"./getMetaValue-Ciie50y4.js";import"./useFocusRing-UNBL1K6_.js";import"./useHover-BoxDAK9q.js";import"./FieldError-TVNijSW9.js";import"./Text-CE0xQix5.js";import"./Form-BoKIvfLm.js";import"./useFormValidation-CTysNA6d.js";import"./ListBox-kAKS78q1.js";import"./useCollection-C7zVpysV.js";import"./CollectionBuilder-CFyXoM7A.js";import"./keyboard-aR30dB6k.js";import"./FocusScope-CidfQCqn.js";import"./useEvent-DwJGdyXE.js";import"./useControlledState-Bussyi8Z.js";import"./useLoadMoreSentinel-BZzWqD7g.js";import"./Autocomplete-SMR5cJxp.js";import"./useLocalizedStringFormatter-BJg8iJOT.js";import"./SelectionIndicator-D9SzhdUL.js";import"./Separator-DuKEds9l.js";import"./useListState-1wCYlX8B.js";import"./Dialog-DhiW1TVp.js";import"./Heading-DZ7R-VW6.js";import"./useOverlayTriggerState-ByoJ5Jcx.js";import"./VisuallyHidden-CRSHrk8h.js";import"./animation-CMtB52UL.js";import"./useField-2Jc2rL9i.js";import"./useFormReset-D5CUqTl6.js";import"./Input-DV2h9leg.js";import"./SearchField-ChQq8XBN.js";import"./useTextField-ByQc-R8C.js";import"./useFilter-C9S59HvC.js";import"./useCollectionAdapter-D-WI9lMr.js";import"./Avatar-Csrb8flb.js";import"./Skeleton-Dk6r5WlR.js";import"./FieldLabel-CwXFmuqz.js";import"./FieldError-D2jo-AOc.js";import"./Popover-BnOCkVPf.js";import"./Text-BXNv118Y.js";import"./ButtonIcon-B4hmXjD7.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onFirstPage: noop,
    onNextPage: noop,
    onPreviousPage: noop,
    onLastPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...o.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showFirstLastButtons: true
  }
}`,...t.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args
  }
}`,...r.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...WithFirstLastButtons.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined,
    onFirstPage: undefined,
    onLastPage: undefined
  }
}`,...i.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 20,
    hasPreviousPage: true,
    getLabel: ({
      offset,
      pageSize,
      totalCount
    }) => {
      const page = Math.floor((offset ?? 0) / pageSize) + 1;
      const totalPages = Math.ceil((totalCount ?? 0) / pageSize);
      return \`Page \${page} of \${totalPages}\`;
    }
  }
}`,...p.parameters?.docs?.source}}};g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...g.parameters?.docs?.source}}};const Co=["Default","WithFirstLastButtons","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{i as CursorPagination,p as CustomLabel,o as Default,g as EmptyState,r as FirstPage,a as LastPage,s as MiddlePage,t as WithFirstLastButtons,n as WithoutPageSizeOptions,Co as __namedExportsOrder,Fo as default};
