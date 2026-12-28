import{T as f}from"./TablePagination-CKLcTVUE.js";import"./iframe-CCmbtHkd.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-ChiROROT.js";import"./index-CK4p-q5h.js";import"./Select-oONkgPh-.js";import"./BUIRoutingProvider-B0qGTvIH.js";import"./openLink-Df-HDoBh.js";import"./Button-BwGp70jI.js";import"./utils-DXiOxQAM.js";import"./Label-D4hQ9kpa.js";import"./Hidden-DkKRqrky.js";import"./filterDOMProps-Dtayo38N.js";import"./useLabel-DfRnM2A-.js";import"./useLabels-BSVd0Nkd.js";import"./number-CZ-G-uzB.js";import"./I18nProvider-K3A6EqLd.js";import"./useButton-DS-hDHX_.js";import"./usePress-CsWhCoxf.js";import"./textSelection-Qgp-OgiZ.js";import"./getMetaValue-BEted3jP.js";import"./useFocusRing-DdQYL9Tw.js";import"./useHover-D9bATm2k.js";import"./FieldError-fwvbOD4s.js";import"./Text-Bz3jsYay.js";import"./Form-BJFn3kRL.js";import"./useFormValidation-CQP2143b.js";import"./ListBox-BcW2NdMF.js";import"./useCollection-BSQulocz.js";import"./CollectionBuilder-DDmQTebG.js";import"./keyboard-CSTRwf_e.js";import"./FocusScope-1mICWjsp.js";import"./useEvent-DHWz9q34.js";import"./useControlledState-CZPpSca_.js";import"./useLoadMoreSentinel-BA4tC2SL.js";import"./Autocomplete-rl15AFxe.js";import"./useLocalizedStringFormatter-OTnvAE5o.js";import"./SelectionIndicator-yRsJBJUJ.js";import"./Separator-DuVEeCjo.js";import"./useListState-ENSpBevO.js";import"./Dialog-gFEBGkpm.js";import"./Heading-BnWnFq-R.js";import"./useOverlayTriggerState-CEuq1blY.js";import"./VisuallyHidden-CD-c7wog.js";import"./animation-DxlfGNHF.js";import"./useField-DAQdefsD.js";import"./useFormReset-Cn2joQqv.js";import"./Input-BmbijFw-.js";import"./SearchField-DpYxd74F.js";import"./useTextField-o0a3Xsbp.js";import"./useFilter-xb7SUf5F.js";import"./useCollectionAdapter-CTAOAn_1.js";import"./Avatar-Dau4m8Yc.js";import"./Skeleton-DVqeLARf.js";import"./FieldLabel-eiF0uZSk.js";import"./FieldError-Cp_LwT9p.js";import"./Popover-C5PhNA5V.js";import"./Text-ByckPw4Y.js";import"./ButtonIcon-C5G8DDDy.js";const e=()=>{},Fo={title:"Backstage UI/TablePagination",component:f,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"},showFirstLastButtons:{control:"boolean"}}},o={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onFirstPage:e,onNextPage:e,onPreviousPage:e,onLastPage:e,onPageSizeChange:e,showPageSizeOptions:!0}},t={args:{...o.args,showFirstLastButtons:!0}},r={args:{...t.args}},a={args:{...t.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},s={args:{...t.args,offset:40,hasPreviousPage:!0}},n={args:{...o.args,showPageSizeOptions:!1}},i={args:{...o.args,offset:void 0,onFirstPage:void 0,onLastPage:void 0}},p={args:{...o.args,offset:20,hasPreviousPage:!0,getLabel:({offset:u,pageSize:m,totalCount:c})=>{const P=Math.floor((u??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${P} of ${l}`}}},g={args:{...o.args,totalCount:0,hasNextPage:!1}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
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
