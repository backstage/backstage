import{T as f}from"./TablePagination-B9uArpwz.js";import"./iframe-C9QcaO5d.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-GvX-OEme.js";import"./index-Df90B6oG.js";import"./Select-CwLWueYk.js";import"./BUIRoutingProvider-D1TotyDa.js";import"./openLink-zq1wqsa6.js";import"./Button-DfbCTugn.js";import"./utils-J1hCKG7X.js";import"./Label-DwXWbOYq.js";import"./Hidden-Df02jfjO.js";import"./filterDOMProps-Dbv_j07o.js";import"./useLabel-BL9iOcGJ.js";import"./useLabels-CqidSK5T.js";import"./number-CIqYPJTv.js";import"./I18nProvider-DOsbEO_j.js";import"./useButton-ShLGvW1K.js";import"./usePress-nj3VaQMO.js";import"./textSelection-teSazwNH.js";import"./getMetaValue-wVLxFFO5.js";import"./useFocusRing-cbLXyo-J.js";import"./useHover-Dg0OfThU.js";import"./FieldError-CTBcPGdx.js";import"./Text-C6gSpqkf.js";import"./Form-CHX1tRd9.js";import"./useFormValidation-quUlGsbm.js";import"./ListBox-cCDireDW.js";import"./useCollection-BN-Ygsru.js";import"./CollectionBuilder-CKY1-57B.js";import"./keyboard-DBtMuoG1.js";import"./FocusScope-CCp_QrmE.js";import"./useEvent-BXbyuqkQ.js";import"./useControlledState-CTfKET7W.js";import"./useLoadMoreSentinel-CAkzQE9I.js";import"./Autocomplete-D-3jkDfm.js";import"./useLocalizedStringFormatter-CuiHI18V.js";import"./SelectionIndicator-CDN6bpKm.js";import"./Separator-CCForbMA.js";import"./useListState-CCodwslq.js";import"./Dialog-CG5MxWHO.js";import"./Heading-dTOw48Dx.js";import"./useOverlayTriggerState-Dsw7MKWB.js";import"./VisuallyHidden-Doy_bHyz.js";import"./animation-DErn53Pe.js";import"./useField-Ctho9lXy.js";import"./useFormReset-BYAfe3BS.js";import"./Input-C7HSCLWb.js";import"./SearchField-C4ATqUvv.js";import"./useTextField-nA9REry9.js";import"./useFilter-CtWMnGQ4.js";import"./useCollectionAdapter-BpQfBbuX.js";import"./Avatar-CtULNfQV.js";import"./Skeleton-C8qTezgD.js";import"./FieldLabel-Y_IDHKtL.js";import"./FieldError-D0Q-Ch4d.js";import"./Popover-BiAGDLmh.js";import"./Text-gTwx7UKQ.js";import"./ButtonIcon-DSpYx0kB.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
