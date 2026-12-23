import{T as f}from"./TablePagination-DaPGrXL8.js";import"./iframe-Czp0IO4u.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-DXxi5bBR.js";import"./index-B4ewpTJW.js";import"./Select-C1H0MUES.js";import"./BUIRoutingProvider-BxNU4iAM.js";import"./openLink-Tes_WLqJ.js";import"./Button-De9ZQQ7g.js";import"./utils-CbZ_h1rv.js";import"./Label-DLAdbHi7.js";import"./Hidden-CnT28KOj.js";import"./filterDOMProps-ZnuvTNwl.js";import"./useLabel-DWgpaGaQ.js";import"./useLabels-CpRbVLON.js";import"./number-BGtq3P2n.js";import"./I18nProvider-BRg3Om4T.js";import"./useButton-BeGr9lto.js";import"./usePress-5VLyKv4W.js";import"./textSelection-R1gNQ9Xd.js";import"./getMetaValue-Dt6yCD7g.js";import"./useFocusRing-DA2zG5Jq.js";import"./useHover-C_LVEcsq.js";import"./FieldError-BcxZEjRU.js";import"./Text-DXyEhtcs.js";import"./Form-BfB1zb3N.js";import"./useFormValidation-BYyOAb3y.js";import"./ListBox-BwVJI69w.js";import"./useCollection-CsbaHecJ.js";import"./CollectionBuilder-DR00resc.js";import"./keyboard-CSQ3DPOz.js";import"./FocusScope-yZYvYDAE.js";import"./useEvent-A7SmS-55.js";import"./useControlledState-BSU4l54r.js";import"./useLoadMoreSentinel-B4Tu-EAM.js";import"./Autocomplete-mhoi6l2P.js";import"./useLocalizedStringFormatter-C9FnnIcl.js";import"./SelectionIndicator-Dyw1YUL5.js";import"./Separator-DTgbjAmd.js";import"./useListState-uyg4egyc.js";import"./Dialog-BLRiW_wC.js";import"./Heading-DDkpQ8XF.js";import"./useOverlayTriggerState-BYuA4xMY.js";import"./VisuallyHidden-DgIfpA7g.js";import"./animation-B6ssBlDN.js";import"./useField-BXqBnHc2.js";import"./useFormReset-Dww6ZB3l.js";import"./Input-CFhq98jR.js";import"./SearchField-DubEbJ8A.js";import"./useTextField-BTz5W8lo.js";import"./useFilter-RCQ4BRha.js";import"./useCollectionAdapter-D6VKWdYJ.js";import"./Avatar-BhCtx745.js";import"./Skeleton-DEdifyAv.js";import"./FieldLabel-irKs2VgD.js";import"./FieldError-BAoVE3e9.js";import"./Popover-Dpw_-_7Q.js";import"./Text-wgzpMlMS.js";import"./ButtonIcon-DWGPJOuL.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
