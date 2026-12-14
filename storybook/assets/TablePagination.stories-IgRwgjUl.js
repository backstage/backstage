import{T as P}from"./TablePagination-oaxCmEUW.js";import"./iframe-D67aw3Li.js";import"./preload-helper-PPVm8Dsz.js";import"./useObjectRef-e7rBfUPJ.js";import"./index-Bc2jwloZ.js";import"./Select-wpycBb-N.js";import"./BUIRoutingProvider-_r07RzAP.js";import"./useFocusRing-BMSgxXCE.js";import"./Button-BsVE6sId.js";import"./utils-DRb9aJws.js";import"./Label-BtNbF6bG.js";import"./Hidden-BjsKWBoL.js";import"./useLabel-D_59008U.js";import"./useLabels-DEnQVAHq.js";import"./number-avcteVDp.js";import"./I18nProvider-DlK0tiUW.js";import"./useButton-rI54whem.js";import"./usePress-BZW3N-l3.js";import"./textSelection-CW86P7W5.js";import"./getMetaValue-Dx0ybEQ7.js";import"./useHover-DovdLoWK.js";import"./FieldError-CfrQPz9t.js";import"./Text-LbNH5eUg.js";import"./Form-BBrRao7x.js";import"./useFormValidation-CgJBA2ru.js";import"./ListBox-XHXG9ujw.js";import"./useCollection-Wu46Q6hD.js";import"./keyboard-CXx2KJ4q.js";import"./FocusScope-BenpzrF6.js";import"./useEvent-6Sqq1tOg.js";import"./useControlledState-BNnTBjpA.js";import"./useLoadMoreSentinel-DKI0MQEN.js";import"./Autocomplete-Bm5AVa-9.js";import"./useLocalizedStringFormatter-DhfF7mQc.js";import"./SelectionIndicator-tGxpkciw.js";import"./useListState-BbIggifK.js";import"./Dialog-CK3Tv9KJ.js";import"./Heading-DkBbtykE.js";import"./useOverlayTriggerState-CdMOrDkW.js";import"./VisuallyHidden-CMgQJKix.js";import"./animation-D5KMiVyx.js";import"./useField-B9NZ-Opq.js";import"./useFormReset-Dyi0yCq-.js";import"./Input-Zr89ATx2.js";import"./SearchField-BLTo2muQ.js";import"./useTextField-CepjMLxZ.js";import"./useFilter-Ddh011Ek.js";import"./useCollectionAdapter-DvbGsnb7.js";import"./Avatar-CT2x-46e.js";import"./Skeleton-Bw_OZ71s.js";import"./FieldLabel-DT_Hy7Lw.js";import"./FieldError-MrL9hl2W.js";import"./Popover-DwPbRllb.js";import"./Text-wnCBhA2y.js";import"./ButtonIcon-DXJZ3XYA.js";const p=()=>{},de={title:"Backstage UI/TablePagination",component:P,argTypes:{offset:{control:"number"},pageSize:{control:"radio",options:[5,10,20,30,40,50]},totalCount:{control:"number"},hasNextPage:{control:"boolean"},hasPreviousPage:{control:"boolean"},showPageSizeOptions:{control:"boolean"}}},e={args:{offset:0,pageSize:10,totalCount:100,hasNextPage:!0,hasPreviousPage:!1,onNextPage:p,onPreviousPage:p,onPageSizeChange:p,showPageSizeOptions:!0}},o={args:{...e.args}},a={args:{...e.args,offset:90,hasNextPage:!1,hasPreviousPage:!0}},r={args:{...e.args,offset:40,hasPreviousPage:!0}},t={args:{...e.args,showPageSizeOptions:!1}},s={args:{...e.args,offset:void 0}},n={args:{...e.args,offset:20,hasPreviousPage:!0,getLabel:({offset:g,pageSize:m,totalCount:c})=>{const u=Math.floor((g??0)/m)+1,l=Math.ceil((c??0)/m);return`Page ${u} of ${l}`}}},i={args:{...e.args,totalCount:0,hasNextPage:!1}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    offset: 0,
    pageSize: 10,
    totalCount: 100,
    hasNextPage: true,
    hasPreviousPage: false,
    onNextPage: noop,
    onPreviousPage: noop,
    onPageSizeChange: noop,
    showPageSizeOptions: true
  }
}`,...e.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args
  }
}`,...o.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 90,
    hasNextPage: false,
    hasPreviousPage: true
  }
}`,...a.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: 40,
    hasPreviousPage: true
  }
}`,...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    showPageSizeOptions: false
  }
}`,...t.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    offset: undefined
  }
}`,...s.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`{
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
}`,...n.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`{
  args: {
    ...Default.args,
    totalCount: 0,
    hasNextPage: false
  }
}`,...i.parameters?.docs?.source}}};const he=["Default","FirstPage","LastPage","MiddlePage","WithoutPageSizeOptions","CursorPagination","CustomLabel","EmptyState"];export{s as CursorPagination,n as CustomLabel,e as Default,i as EmptyState,o as FirstPage,a as LastPage,r as MiddlePage,t as WithoutPageSizeOptions,he as __namedExportsOrder,de as default};
