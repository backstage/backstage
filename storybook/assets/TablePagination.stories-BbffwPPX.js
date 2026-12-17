import{T as f}from"./TablePagination-CX4uFMxA.js";import"./iframe-BFv1KBRp.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-CwKriYXh.js";import"./index-F5Z7CdUs.js";import"./Select-C64gPNS-.js";import"./BUIRoutingProvider-CfG8YzFY.js";import"./openLink-J4TW872W.js";import"./Button-jGe_TcnO.js";import"./utils-BeXR6yW7.js";import"./Label-BWX2huP6.js";import"./Hidden-BXeSsnUB.js";import"./filterDOMProps-CpvZMjAh.js";import"./useLabel-B42r5W8T.js";import"./useLabels-B7pOfBFj.js";import"./number-DO4mQ6LA.js";import"./I18nProvider-BJd2_UjS.js";import"./useButton-Cty3_2Fs.js";import"./usePress-DAa9TE0W.js";import"./textSelection-D8Et-JPN.js";import"./getMetaValue-wJYx8Y2w.js";import"./useFocusRing-BtxMrs4Y.js";import"./useHover-5yLYWVSb.js";import"./FieldError-eRSuw9aN.js";import"./Text-BR4A0IVh.js";import"./Form-atPaLSMK.js";import"./useFormValidation-BdhLEP9E.js";import"./ListBox-DaLP8Unf.js";import"./useCollection-C0R-mtuD.js";import"./CollectionBuilder-DjvLRScM.js";import"./keyboard-DTejeXiH.js";import"./FocusScope-6V3KuAlg.js";import"./useEvent-B_O6AS8A.js";import"./useControlledState-DyVL--oe.js";import"./useLoadMoreSentinel-DgIAWMFo.js";import"./Autocomplete-CPP2g-LV.js";import"./useLocalizedStringFormatter-edVEQ9Pz.js";import"./SelectionIndicator-Ci3y4BB6.js";import"./Separator-Ca1UvbFG.js";import"./useListState-Dxa2FtHE.js";import"./Dialog-2Rtkx2hm.js";import"./Heading-Bwp5VF38.js";import"./useOverlayTriggerState-CnMZFSTY.js";import"./VisuallyHidden-vZYRGWlG.js";import"./animation-FJIYDZX_.js";import"./useField-CUnL-MfR.js";import"./useFormReset-Bawhk7yk.js";import"./Input-DtocqcLj.js";import"./SearchField-CK2q-igS.js";import"./useTextField-DF2CJyAW.js";import"./useFilter-CxN5pTYB.js";import"./useCollectionAdapter-DsIHLxnO.js";import"./Avatar-B3nw5WhA.js";import"./Skeleton-C182-BBJ.js";import"./FieldLabel-a2396vQk.js";import"./FieldError-BDBasz6e.js";import"./Popover-_A0gqzkv.js";import"./Text-jEnYvG4g.js";import"./ButtonIcon-BojQf-NG.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
