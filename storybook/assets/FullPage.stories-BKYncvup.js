import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-C4SoTSOG.js";import{T as y}from"./TestRouter-BNfUyyMK.js";import{P as l}from"./PluginHeader-DGprSdth.js";import{C as p}from"./Container-DoDq6Y7E.js";import{T as t}from"./Text-GyF1sigf.js";import{B as j}from"./BUIProvider-aqW_oSCz.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DJHllSuw.js";import"./index-CSJ6xwMw.js";import"./utils-BlJL7LJd.js";import"./useObjectRef-B_ABXSrM.js";import"./useCollection-D3faT-kC.js";import"./useFocusRing-DAI3fRj5.js";import"./Hidden-CHpNLTyZ.js";import"./keyboard-BlEIJAE3.js";import"./getMetaValue-DCF01JJa.js";import"./FocusScope-B_WVdHoG.js";import"./useEvent-Bm2m3dxC.js";import"./I18nProvider-n1GlmX1O.js";import"./usePress-Bdnoh6bu.js";import"./textSelection-ClO6EZbP.js";import"./useControlledState-oGOLnJed.js";import"./Link--IKlJFzn.js";import"./useLink-DxK9yRrw.js";import"./useHover-CrFJdZUW.js";import"./useLocalizedStringFormatter-Ba1AUux0.js";import"./Button-C-Zv0qKj.js";import"./Label-CE8CXatf.js";import"./useLabel-_Hyy4RBr.js";import"./useLabels-Dfa6q-dz.js";import"./number-CAbQVXR7.js";import"./useButton-BH0m6SP3.js";import"./Menu-D8wyx-kP.js";import"./Autocomplete-BO6NwEBG.js";import"./useLoadMoreSentinel-DC3r14a5.js";import"./Input-DGyKJwRl.js";import"./ListBox-CMTeXQFh.js";import"./SelectionIndicator-D7thBYXi.js";import"./Text-BsLTH3KJ.js";import"./useListState-CWHQC72u.js";import"./Dialog-CqCwn8Hi.js";import"./Heading-D983Piim.js";import"./useOverlayTriggerState-COu4nGz_.js";import"./VisuallyHidden-BWyOtuaU.js";import"./animation-B753j-Er.js";import"./SearchField-BWNTBUbB.js";import"./FieldError-CAExgeM9.js";import"./Form-DHQ3qoMY.js";import"./useFormValidation-CSLNbQk-.js";import"./useTextField-BSseQUHL.js";import"./useField-BG6RfOy9.js";import"./useFormReset-Cb2GwmrN.js";import"./Virtualizer-DeC7DTpq.js";import"./useFilter-CsUABF2T.js";import"./getNodeText-ByyYs4cf.js";import"./BUIRoutingProvider-Du0r29RU.js";import"./Link-CoGvwO1u.js";import"./Tooltip-CX9LTRAl.js";import"./useTooltipTriggerState-CEA8DfVJ.js";import"./VisuallyHidden-BOPtXyTG.js";import"./Tabs-Ct8uV86o.js";import"./useHasTabbableChild-DSBJ_aEU.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
